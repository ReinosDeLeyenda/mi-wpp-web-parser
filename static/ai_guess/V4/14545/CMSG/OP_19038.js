window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_19038", {
  opcode: "OP_19038",
  guessedName: "CMSG_PETITION_SIGN",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Petition GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte 1", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_PETITION_SIGN [19038 / 0x4A5E] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
