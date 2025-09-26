import z, { email } from "zod";

export const CreateUserSchema= z.object({
    username:z.string().min(3).max(20),
    name:z.string(),
    email:z.email(),
    password: z.string(),

})

export const SigninSchema = z.object({
    email: z.string().min(3).max(20),
    password: z.string(),
})

export const RoomSchema= z.object({
    roomCode:z.string()
})