window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_31428", {
  opcode: "OP_31428",
  guessedName: "CMSG_OFFER_PETITION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk UInt3 1", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["Petition GUID", fg_11.formatted]); off = fg_11.offset;
    const fg_12 = readFullGuid(bytes, off); if (!fg_12) return null;
    fields.push(["Target GUID", fg_13.formatted]); off = fg_13.offset;
    return {
      title: "CMSG_OFFER_PETITION [31428 / 0x7AC4] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
