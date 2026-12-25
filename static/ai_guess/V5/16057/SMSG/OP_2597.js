window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2597", {
  opcode: "OP_2597",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 5) return null;
  return [["Mode", `${bytes[0]}`], ["Action Value", `${readU32(bytes, 1)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_ACTION_BUTTONS_UPDATE [2597 / 0x0A25] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});