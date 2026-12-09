import {z} from "zod";

const passwordSchema = z.string()
    .min(8, 'Password must containt at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number')
    .regex(/[^A-Za-z0-9\s]/, 'Password must contain a special character');         

export const registerSchema = z.object({
    firstName: z.string().trim().min(1, 'First name cannot be empty'),
    lastName: z.string(),
    email: z.email(),
    password: passwordSchema
})