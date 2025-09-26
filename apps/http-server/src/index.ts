import { prismaClient } from "@repo/db/client";
import express, { Request, response, Response } from "express"
import { middleware } from "./middleware";
import { CreateUserSchema, RoomSchema, SigninSchema } from "@repo/common";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "@repo/backend-common";
const app = express();
app.use(express.json())

app.get("/healthcheck", middleware, (req: any, res: any) => {
    res.send("hi there")
})

app.post("/signup", async (req: Request, res: Response) => {
    const parsedData = CreateUserSchema.safeParse(req.body)
    if (!parsedData.success) {
        res.json({
            messgae: "Incorrect Input Format"
        });
        return;
    }
    try {
        const userExists = await prismaClient.user.findFirst({
            where: {
                email: parsedData.data.email
            }
        })
        const usernameUsed=await prismaClient.user.findFirst({
            where: {
                username: parsedData.data.username
            }
        })
        if (userExists) {
            // redirect to signin
            res.status(409).json({
                message: "User Exists, sign in please"
            })
        } 
        if(usernameUsed){
            res.status(409).json({
                message:"Username already in use, please choose a different one"
            })
        }
        else {
            const result = await prismaClient.user.create({
                data: {
                    name: parsedData.data.name,
                    username: parsedData.data.username,
                    email: parsedData.data.email,
                    password: parsedData.data.password
                }
            })
            res.json({
                message: "User Created "
            })
        }
    } catch (e) {
        res.status(404).json({
            "message":"Some internal error occurred"
        })
        console.log(e)
        return;
    }
})

app.post("/signin", async (req: Request, res: Response) => {

    const parsedData = SigninSchema.safeParse(req.body)
    if (!parsedData.success) {
        res.json({
            messgae: "Incorrect Input Format"
        });
        return;
    }
    try {
        const result = await prismaClient.user.findFirst({
            where: {
                email: parsedData.data.email,
                password: parsedData.data.password
            }
        })
        if (result) {
            const token = jwt.sign({
                userId: result.id
            }, JWT_SECRET)
            res.send(token)
        }
    } catch (e) {
        return;
    }
})

app.get("/room", middleware, async (req: Request, res: Response) => {
    const userId = req.userId;
    try {
        if (userId) {
            const room = await prismaClient.room.create({
                data: {
                    adminId: userId
                }
            })
            res.json({
                roomId: room.id,
                roomCode: room.roomCode
            })
        }
    } catch (e) {
        console.log(e)
        return;
    } finally {
        res.status(404).json({
            message: "Some error occured while creating room"
        })
    }
})

app.post("/room", middleware, async (req: Request, res: Response) => {
    const parsedData = RoomSchema.safeParse(req.body);
    if (!parsedData.success) {
        res.status(404).json({
            message: "Room not Found"
        })
    }
    try {
        const room = await prismaClient.room.findFirst({
            where: {
                roomCode: parsedData.data?.roomCode
            }
        })
        if (room) {
            // redirect
            res.send("success!")
        }
    } catch(e) {
        console.log(e)
        return;
    } finally{
        res.status(404).json({
            message: "Room not Found"
        })
    }

})

app.listen(3001);
