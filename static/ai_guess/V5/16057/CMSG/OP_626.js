window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_626", {
  opcode: "OP_626",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Stand State / Value", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_STAND_STATE_CHANGE [626 / 0x0272] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});