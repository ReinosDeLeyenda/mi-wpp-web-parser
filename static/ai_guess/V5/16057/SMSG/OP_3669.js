window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3669", {
  opcode: "OP_3669",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["AreaTrigger / Event ID", `${readU32(bytes, 0)}`], ["Param", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_AREA_TRIGGER_MESSAGE [3669 / 0x0E55] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});