window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3729", {
  opcode: "OP_3729",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Server Time", `${readU32(bytes, 0)}`], ["Daily Reset", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUERY_TIME_RESPONSE [3729 / 0x0E91] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});