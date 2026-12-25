window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2119", {
  opcode: "OP_2119",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["WorldState ID", `${readU32(bytes, 0)}`], ["Timer / Value", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_WORLD_STATE_UI_TIMER_UPDATE [2119 / 0x0847] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});