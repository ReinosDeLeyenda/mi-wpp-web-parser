window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11326", {
  opcode: "OP_11326",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    const fields = g ? [["Unit / Primary GUID", g.formatted]] : [["Header Uint32", `${bytes.length >= 4 ? readU32(bytes, 0) : 0}`]];
    fields.push(["Payload Size", `${bytes.length} bytes`]);
    return { title: "SMSG_SPELL_EXECUTE_LOG [11326 / 0x2C3E] (V3 / Build 49345)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});
