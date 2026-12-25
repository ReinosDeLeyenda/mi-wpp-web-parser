window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2856", {
  opcode: "OP_2856",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 17) return null;
  return [["Type", `${readU32(bytes, 0)}`], ["Flight Speed", `${readF32(bytes, 13).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE_FLIGHT_SPEED [2856 / 0x0B28] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});