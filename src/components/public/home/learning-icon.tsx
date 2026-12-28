type IconKind="foundation"|"primary"|"middle"|"secondary"|"university"|"vision"|"mission"|"goals"|"play"|"pause";
const paths:Record<IconKind,string>={
  foundation:"M12 21v-8M12 13C4 13 3 8 3 4c5 0 9 2 9 9Zm0 3c0-6 4-9 9-9 0 5-3 9-9 9Z",
  primary:"M12 7c-3-3-7-4-10-3v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7 0-10 3Zm0 0v14",
  middle:"M4 20l4-1 12-12-4-4L4 15l-1 5Zm10-15 4 4M4 20l-1 1",
  secondary:"M12 12h.01M12 5c7 0 10 3 10 7s-3 7-10 7S2 16 2 12s3-7 10-7Zm0 0c-6 0-10 14-4 15s14-13 8-16c-6-3-14 8-8 15",
  university:"m2 9 10-5 10 5-10 5L2 9Zm4 2v5c4 4 8 4 12 0v-5M22 9v7",
  vision:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z",
  mission:"M12 3 15 9 21 12 15 15 12 21 9 15 3 12 9 9 12 3Z",
  goals:"M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5m-5 0 8-8m-4 0h4v4",
  play:"m8 5 12 7-12 7V5Z",
  pause:"M9 5v14M15 5v14"
};
export function LearningIcon({kind}:{kind:string}){
  const key=Object.prototype.hasOwnProperty.call(paths,kind)?kind as IconKind:"primary";
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[key]}/></svg>;
}
