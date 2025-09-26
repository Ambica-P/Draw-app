import { WebSocket, WebSocketServer } from "ws";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "@repo/backend-common"
import { prismaClient } from "@repo/db/client";

const wss= new WebSocketServer({port:8080});

interface User{
    userId:string, 
    ws:WebSocket,
    rooms:string[]
};
const users:User[]=[];

function userAuth(token:string):string|null{
    try{
        const decoded= jwt.verify(token, JWT_SECRET);
        if(typeof decoded=='string'){
            return null;
        }
        if(!decoded){
            return null;
        }
        return decoded.userId;
    } catch(e){
        return null;
    }
}

wss.on("connection", (ws,request)=>{
    const url=request.url;
    if(!url){
        return;
    }
    const queryParams=new URLSearchParams(url.split('?')[1]);
    const token=queryParams.get('token')|| "";
    const userId=userAuth(token);
    if(userId==null){
        ws.close();
        return null;
    }

    users.push({
        userId, 
        ws,
        rooms:[]
    })

    ws.on("message", async(data)=>{
        let parsedData;
        if(typeof data !=="string"){
            parsedData=JSON.parse(data.toString());
        } else{
            parsedData= JSON.parse(data);
        }
        if(parsedData.type=="create-room"){
            await prismaClient.room.create({
                data:{
                    adminId:userId
                }
            });
        }
        if(parsedData.type==="join-room"){
            const user=users.find(x=>x.ws===ws);
            user?.rooms.push(parsedData.roomId);
        }
        if(parsedData.type=="leave-room"){
            const user=users.find(x=>x.ws===ws);
            if(!user){
                return;
            }
            user.rooms=user.rooms.filter(x=>x!=parsedData.roomId);
        }
        if(parsedData.type==="chat"){
            const message= parsedData.message; 
            const roomId= parsedData.roomId; 
            await prismaClient.chat.create({
                data:{
                    message, 
                    userId, 
                    roomId:Number(roomId)
                }
            })
            users.forEach(user=>{
                if(user.rooms.includes(roomId)){
                    user.ws.send(JSON.stringify({
                        type:"chat",
                        message:message,
                        roomId
                    }))
            }})
        
        }
    })


})

// singleton/ db/ users array is unoptimised