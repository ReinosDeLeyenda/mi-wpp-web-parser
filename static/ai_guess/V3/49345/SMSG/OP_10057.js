window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10057", {
  opcode: "OP_10057",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const count = Math.floor(bytes.length / 8);
    const sample = new Array();
    for (let i = 0; i < Math.min(count, 4); i++) {
      sample.push(`ID ${readU32(bytes, i * 8)} = ${readU32(bytes, i * 8 + 4)}`);
    }
    return {
      title: "SMSG_CRITERIA_DATA [10057 / 0x2749] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Criteria Entries Count", `${count}`], ["First Entries", sample.join(" | ")]]
    };
  }
});
