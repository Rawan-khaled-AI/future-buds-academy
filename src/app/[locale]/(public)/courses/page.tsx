// Explicit index route alongside /courses/[slug].
import SectionPage,{generateMetadata as sectionMetadata} from "../[section]/page";
import type {Search} from "@/lib/public/model";
type Props={params:Promise<{locale:string}>;searchParams:Promise<Search>};
const asSection=(props:Props)=>({...props,params:props.params.then(p=>({...p,section:"courses"}))});
export const generateMetadata=(props:Props)=>sectionMetadata(asSection(props));
export default function Courses(props:Props){return <SectionPage {...asSection(props)}/>;}
