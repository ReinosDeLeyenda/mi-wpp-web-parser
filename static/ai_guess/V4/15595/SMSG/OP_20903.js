window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_20903", {
  opcode: "OP_20903",
  guessedName: "SMSG_RESTRICTED_ACCOUNT_WARNING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Arg", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Type", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_RESTRICTED_ACCOUNT_WARNING [20903 / 0x51A7] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
