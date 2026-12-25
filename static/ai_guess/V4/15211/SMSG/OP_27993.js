window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_27993", {
  opcode: "OP_27993",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Empty Notification", "0 bytes"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_COMPLETE_EMPTY [27993 / 0x6D59] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});