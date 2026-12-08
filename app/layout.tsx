import type {Metadata} from 'next';
import './style.css';
export const metadata:Metadata={title:"Santa's Workshop Rush | Live Christmas Drawing Game",description:'Host-controlled multiplayer Christmas drawing challenge'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
