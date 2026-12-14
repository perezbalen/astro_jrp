import {atom} from '../feed.xml';
import {localizedPages} from '@/utils/locales';
export async function getStaticPaths(){
 const posts=(await localizedPages()).filter(p=>p.kind==='posts');
 return [...new Set(posts.map(p=>p.lang))].map(locale=>({params:{locale}}));
}
export function GET({params}:{params:{locale:string}}){return atom(params.locale)}
