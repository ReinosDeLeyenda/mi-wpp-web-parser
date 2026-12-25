window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2942", {
  opcode: "OP_2942",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 6) return null;
  return [["Entry / Map", `${readU32(bytes, 2)}`], ["Criteria Block Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_INITIAL_ACHIEVEMENTS [2942 / 0x0B7E] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});