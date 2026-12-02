import express, { json } from "express"
import router from "./router.js";

const PORT_NUMBER = 8080;

const app = express();

app.use(express.json());

app.use("/", router)

app.listen(PORT_NUMBER, ()=>{
    console.log(`LISTENING ON PORT ${PORT_NUMBER}`)
})