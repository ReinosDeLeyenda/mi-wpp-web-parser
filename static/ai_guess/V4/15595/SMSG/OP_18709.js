window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_18709", {
  opcode: "OP_18709",
  guessedName: "SMSG_UPDATE_INSTANCE_OWNERSHIP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["IOwnInstance", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UPDATE_INSTANCE_OWNERSHIP [18709 / 0x4915] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
