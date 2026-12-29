import {SERVICES,AREAS,cors} from "./_core.js";
export default (req,res)=>{cors(res);if(req.method==="OPTIONS")return res.status(204).end();res.json({ok:true,business:"FreshFold Laundry, Abuja",currency:"NGN",services:SERVICES,areas:AREAS,delivery_fee:1000,free_delivery_over:10000});};
