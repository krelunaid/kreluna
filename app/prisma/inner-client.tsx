"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";

export default function InnerClient(){
  const path = usePathname();
  useEffect(()=>{
    if(!path || document.querySelector('.prisma'))return;
    let closed=false;
    let cleanup:(()=>void)|undefined;
    import('./interior.js').then(({interior})=>{
      if(!closed)cleanup=interior(path);
    }).catch(()=>{ /* The document, links and forms work independently. */ });
    return ()=>{closed=true;cleanup?.()};
  },[path]);
  return null;
}
