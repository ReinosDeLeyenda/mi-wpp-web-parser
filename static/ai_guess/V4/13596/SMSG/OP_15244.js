window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_15244", {
  opcode: "OP_15244",
  guessedName: "SMSG_UPDATE_INSTANCE_OWNERSHIP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["IOwnInstance", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UPDATE_INSTANCE_OWNERSHIP [15244 / 0x3B8C] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
