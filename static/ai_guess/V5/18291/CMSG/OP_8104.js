window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_8104", {
  opcode: "OP_8104",
  guessedName: "CMSG_MAIL_RETURN_TO_SENDER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Mailbox GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Mail Id", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    const fg_12 = readFullGuid(bytes, off); if (!fg_12) return null;
    fields.push(["Sender GUID", fg_13.formatted]); off = fg_13.offset;
    return {
      title: "CMSG_MAIL_RETURN_TO_SENDER [8104 / 0x1FA8] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
