// Pure, so the offline editor and the build script run the very same rules.
// The Studio keeps author input and the Rust packet separate from this view.
export function printLanguage({labels,titles,rules}){
  const exact=new Map(labels);
  const patterns=rules.map(([source,put])=>[new RegExp(source,'gu'),put]);
  function renamed(text){
    if(!text)return text;
    if(exact.has(text))return exact.get(text);
    for(const [,from,to] of titles)text=text.replaceAll(from,to);
    return patterns.reduce((value,[find,put])=>value.replace(find,put),text);
  }
  function card(c){
    const title=titles.find(([code,original])=>code===c.code&&original===c.name);
    return {...c,name:title?.[2]??c.name,text:renamed(c.text),theme:renamed(c.theme)};
  }
  return {renamed,card};
}
