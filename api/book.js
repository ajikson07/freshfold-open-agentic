import {cors,availability,quote,bookings,AREAS} from "./_core.js";
export default async(req,res)=>{cors(res);if(req.method==="OPTIONS")return res.status(204).end();
 if(req.method==="GET"){const b=bookings.get(String(req.query.reference||"").toUpperCase());return b?res.json({ok:true,booking:b}):res.status(404).json({ok:false,reason:"booking not found"});}
 if(req.method!=="POST")return res.status(405).json({ok:false,reason:"POST to book, GET ?reference= to look up"});
 const b=typeof req.body==="string"?JSON.parse(req.body||"{}"):(req.body||{});
 if(b.action==="quote")return res.json(quote(b.service_id,b.quantity));
 const q=quote(b.service_id,b.quantity);if(!q.ok)return res.status(400).json(q);
 if(!b.customer_name)return res.status(400).json({ok:false,reason:"customer_name needed"});
 if(!AREAS.some(a=>a.toLowerCase()===String(b.area||"").toLowerCase()))return res.status(400).json({ok:false,reason:"area must be one of "+AREAS.join(", ")});
 const av=availability(b.date);if(!av.ok||av.closed)return res.status(400).json({ok:false,reason:av.reason||"closed Sundays"});
 const slot=av.slots.find(s=>s.time===b.time);if(!slot||!slot.available)return res.status(409).json({ok:false,reason:"slot unavailable",free:av.slots.filter(s=>s.available).map(s=>s.time)});
 let h=0;for(const c of [b.customer_name,b.date,b.time,b.service_id].join("|"))h=(h*31+c.charCodeAt(0))>>>0;
 const reference="FF-"+h.toString(36).toUpperCase().padStart(6,"0").slice(0,6);
 const booking={...b,reference,total:q.total,currency:"NGN",status:"confirmed",created_via:"api"};
 bookings.set(reference,booking);res.status(201).json({ok:true,booking});};
