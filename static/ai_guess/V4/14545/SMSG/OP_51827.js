window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_51827", {
  opcode: "OP_51827",
  guessedName: "SMSG_UPDATE_INSTANCE_OWNERSHIP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["IOwnInstance", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UPDATE_INSTANCE_OWNERSHIP [51827 / 0xCA73] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
