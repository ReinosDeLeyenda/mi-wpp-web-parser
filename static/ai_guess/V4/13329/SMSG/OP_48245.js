window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_48245", {
  opcode: "OP_48245",
  guessedName: "SMSG_GROUP_UNINVITE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Reason", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_GROUP_UNINVITE [48245 / 0xBC75] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
