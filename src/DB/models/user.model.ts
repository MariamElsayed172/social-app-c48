import { InferSchemaType, Schema, model } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    bio: { type: String, default: "", maxlength: 160 },
    following: [{ type: Schema.Types.ObjectId, ref: "User" }],
    profilePicture:{
      key:{type: String},
      url:{type: String}
    },
    isPrivate:{
      type: Boolean,
      default: false
    }

  },
  {
    timestamps: true,
  },
);

export type IUser = InferSchemaType<typeof userSchema>;
export const UserModel = model("User", userSchema);
