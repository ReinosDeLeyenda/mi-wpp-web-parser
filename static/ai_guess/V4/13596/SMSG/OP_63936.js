window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_63936", {
  opcode: "OP_63936",
  guessedName: "SMSG_DISMOUNT_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Result", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "SMSG_DISMOUNT_RESULT [63936 / 0xF9C0] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
