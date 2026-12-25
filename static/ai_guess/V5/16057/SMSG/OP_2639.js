window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2639", {
  opcode: "OP_2639",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 24) return null;
  return [["Events Count", `${readU32(bytes, 16)}`], ["Server Time", `${readU32(bytes, 20)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_CALENDAR_SEND_CALENDAR [2639 / 0x0A4F] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});