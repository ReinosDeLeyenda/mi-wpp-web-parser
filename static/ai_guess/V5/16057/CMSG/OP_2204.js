window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2204", {
  opcode: "OP_2204",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Slot / Quest", bytes.length >= 4 ? `${readU32(bytes, 0)}` : `${bytes[0]}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_LOG_REMOVE_QUEST [2204 / 0x089C] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});