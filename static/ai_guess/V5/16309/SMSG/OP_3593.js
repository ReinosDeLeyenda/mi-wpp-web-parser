window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3593", {
  opcode: "OP_3593",
  guessedName: "SMSG_UPDATE_INSTANCE_OWNERSHIP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["IOwnInstance", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UPDATE_INSTANCE_OWNERSHIP [3593 / 0x0E09] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
