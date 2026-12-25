window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_13661", {
  opcode: "OP_13661",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    const fields = g ? [["Target / Unit GUID", g.formatted]] : [["Primary Value (Uint32)", `${bytes.length >= 4 ? readU32(bytes, 0) : 0}`]];
    fields.push(["Payload Size", `${bytes.length} bytes`]);
    return { title: "CMSG_QUEST_OR_ACTION_13661 (0x355D) (V3 / Build 49345)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});
