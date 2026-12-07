
export const runtime = "nodejs";

import { connect } from "@/dbConfig/dbConfig";
import User from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";
import bcryptjs from "bcryptjs";
import { sendEmail } from "@/helpers/mailer";

export async function POST(request: NextRequest) {
  try {
    // 1. Connect to MongoDB before performing operations
    await connect();

    const reqBody = await request.json();
    const { username, email, password } = reqBody;

    // 2. Validate input
    if (!username || !email || !password) {
      return NextResponse.json(
        { error: "Username, email and password are required" },
        { status: 400 }
      );
    }

    console.log("Signup attempt:", { username, email });

    // 3. Check existing user
    const existingEmail = await User.findOne({
  email: email.trim().toLowerCase()
});

const existingUsername = await User.findOne({
  username: username.trim()
});

console.log("Existing email:", !!existingEmail);
console.log("Existing username:", !!existingUsername);

    if (existingEmail) {
  return NextResponse.json(
    { error: "Email already registered" },
    { status: 400 }
  );
}

if (existingUsername) {
  return NextResponse.json(
    { error: "Username already taken" },
    { status: 400 }
  );
}
    

    // 4. Hash password
    const salt = await bcryptjs.genSalt(10);
    const hashedPassword = await bcryptjs.hash(password, salt);

    // 5. Create user
    const newUser = new User({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword
    });

    const savedUser = await newUser.save();

    console.log("USER SAVED SUCCESSFULLY:", savedUser._id);

    // 6. Send verification email separately
    let verificationEmailSent = false;

    try {
      await sendEmail({
        email: savedUser.email,
        emailType: "VERIFY",
        userId: savedUser._id
      });

      verificationEmailSent = true;
      console.log("Verification email sent successfully");
    } catch (emailError: any) {
      console.error("VERIFICATION EMAIL ERROR:", emailError);
    }

    // 7. Return safe user data (never return password)
    return NextResponse.json(
      {
        message: verificationEmailSent
          ? "User created successfully! Verification email sent."
          : "User created, but verification email could not be sent.",
        success: true,
        verificationEmailSent,
        user: {
          _id: savedUser._id,
          username: savedUser.username,
          email: savedUser.email,
          isVerified: savedUser.isVerified
        }
      },
      { status: 201 }
    );

  } catch (error: any) {
    console.error("SIGNUP API ERROR:", error);

    return NextResponse.json(
      {
        error: error.message || "Internal server error"
      },
      { status: 500 }
    );
  }
}
