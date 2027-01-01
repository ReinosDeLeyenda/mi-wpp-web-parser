window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1032", {
  opcode: "OP_1032",
  guessedName: "CMSG_SET_CONTACT_NOTES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    let sEnd_10 = off; while (sEnd_10 < bytes.length && bytes[sEnd_10] !== 0) sEnd_10++;
    if (sEnd_11 >= bytes.length) return null;
    fields.push(["Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_12))]); off = sEnd_12 + 1;
    return {
      title: "CMSG_SET_CONTACT_NOTES [1032 / 0x0408] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
