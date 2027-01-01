window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_23081", {
  opcode: "OP_23081",
  guessedName: "SMSG_COMPRESSED_GUILD_ROSTER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Int32 Field 1", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_COMPRESSED_GUILD_ROSTER [23081 / 0x5A29] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
