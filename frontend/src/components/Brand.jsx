import {AudioLines} from 'lucide-react';
import {Link} from 'react-router-dom';
export default function Brand({light=false,compact=false}){return <Link to="/" className={`vi-brand ${light?'vi-brand-light':''}`} aria-label="NexusCall home"><span className="vi-brand-mark"><AudioLines size={23} strokeWidth={2.1}/></span>{!compact&&<span>Nexus<span className="vi-brand-iq">Call</span><span className="vi-brand-dot">.</span></span>}</Link>;}
