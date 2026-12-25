window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1601", {
  opcode: "OP_1601",
  parse(bytes) {
    if (bytes.length < 3) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const fields = [["Header Bytes", `${bytes[0]} ${bytes[1]} ${bytes[2]}`]];
    if (bytes.length >= 11) {
      fields.push(["Value 1 (Uint32)", `${readU32(bytes, 3)}`]);
      fields.push(["Value 2 (Uint32)", `${readU32(bytes, 7)}`]);
    }
    return {
      title: "SMSG_SET_PROFICIENCY [1601 / 0x0641] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});