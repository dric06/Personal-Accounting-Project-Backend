import { createApp } from "./app";

const app = createApp();
const PORT_NUMBER = 8080;

app.listen(PORT_NUMBER, ()=>{
    console.log(`LISTENING ON PORT ${PORT_NUMBER}`)
})
