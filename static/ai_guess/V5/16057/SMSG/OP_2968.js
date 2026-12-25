window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2968", {
  opcode: "OP_2968",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 21) return null;
  return [["Quest ID", `${readU32(bytes, 17)}`], ["Objective / Count", `${readU32(bytes, 13)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_UPDATE_ADD_CREDIT_SIMPLE [2968 / 0x0B98] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});