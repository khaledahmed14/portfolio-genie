/**
 * Create an admin (or promote an existing user) from the command line.
 *
 *   ADMIN_NAME="Khaled" ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='Str0ngPass!' npm run seed:admin
 *
 * Admins can never be created through /auth/register. The password is only used
 * when the account does not exist yet; an existing account keeps its password.
 */
const Joi = require("joi");
const bcrypt = require("bcrypt");
const config = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const User = require("../model/userModel");

const schema = Joi.object({
  name: Joi.string().trim().min(3).max(60).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(8).max(30).required(),
});

async function main() {
  const { error, value } = schema.validate({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  if (error) throw new Error(`ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required: ${error.message}`);

  await connectDB();

  const existing = await User.findOne({ email: value.email });
  if (existing) {
    existing.role = "admin";
    await existing.save();
    console.log(`Promoted existing user ${existing.email} to admin.`);
    return;
  }

  const passwordHash = await bcrypt.hash(value.password, config.bcryptRounds);
  await User.create({ name: value.name, email: value.email, passwordHash, role: "admin" });
  console.log(`Created admin ${value.email}.`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
