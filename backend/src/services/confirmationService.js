export function isAffirmative(message){
  const text=String(message).replace(/[’‘]/g,"'").replace(/\b(?:aria|arya|aarya)\b/gi,'').replace(/\s+/g,' ').trim();
  const yes="(?:yes|yeah|yep|yup|sure|okay|ok|correct|confirmed|confirm|that(?:'s| is) (?:right|correct|fine)|that works|sounds good|please do|go ahead)";
  return new RegExp('^'+yes+'(?:[,!.;\\s]+(?:'+yes+'|please|thanks|thank you|call me then|bye))*[.!;\\s]*$','i').test(text);
}
