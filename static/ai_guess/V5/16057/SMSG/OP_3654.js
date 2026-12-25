window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3654", {
  opcode: "OP_3654",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Speed / Value", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Counter", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_SWIM_BACK_SPEED [3654 / 0x0E46] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});