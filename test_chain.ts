const clue: any = {};
console.log(clue.reactions?.filter((r: any) => r.type === 'sus').length || 0);
