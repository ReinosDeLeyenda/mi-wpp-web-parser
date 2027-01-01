window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_31275", {
  opcode: "OP_31275",
  guessedName: "SMSG_UPDATE_INSTANCE_OWNERSHIP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["IOwnInstance", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UPDATE_INSTANCE_OWNERSHIP [31275 / 0x7A2B] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
