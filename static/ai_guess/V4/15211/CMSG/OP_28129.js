window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_28129", {
  opcode: "OP_28129",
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
      title: "CMSG_OFFER_PETITION [28129 / 0x6DE1] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
