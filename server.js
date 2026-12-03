import express, { json } from "express"
import authRouter from "./routes/auth.router.js";

const PORT_NUMBER = 8080;

const app = express();

app.use(express.json());

app.use("/auth", authRouter)

app.listen(PORT_NUMBER, ()=>{
    console.log(`LISTENING ON PORT ${PORT_NUMBER}`)
})