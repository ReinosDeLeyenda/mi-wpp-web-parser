window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3089", {
  opcode: "OP_3089",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 10) return null;
  return [["Free Talent Points", `${readU32(bytes, 2)}`], ["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_TALENTS_INFO [3089 / 0x0C11] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});