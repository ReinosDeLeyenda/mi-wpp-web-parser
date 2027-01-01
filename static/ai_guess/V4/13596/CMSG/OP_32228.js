window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_32228", {
  opcode: "OP_32228",
  guessedName: "CMSG_MAIL_DELETE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Mailbox GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Mail Id", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Template Id", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_MAIL_DELETE [32228 / 0x7DE4] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
