import {cors,availability} from "./_core.js";
export default (req,res)=>{cors(res);if(req.method==="OPTIONS")return res.status(204).end();const date=req.query.date||new Date().toISOString().slice(0,10);const r=availability(date);res.status(r.ok?200:400).json(r);};
