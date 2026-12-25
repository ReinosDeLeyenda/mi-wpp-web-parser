window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5365", {
  opcode: "OP_5365",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Quest Count", `${readU32(bytes, 0)}`], ["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_COMPLETION_NPC_RESPONSE [5365 / 0x14F5] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});