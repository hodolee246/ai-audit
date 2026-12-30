package com.shop.assistant.tool;

import java.util.List;

import com.shop.assistant.address.AddressRepository;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

@Component
public class AddressTools {

    private final AddressRepository addressRepository;

    public AddressTools(AddressRepository addressRepository) {
        this.addressRepository = addressRepository;
    }

    @Tool(description = "고객이 저장한 배송지 목록을 조회한다")
    public List<String> getAddresses(ToolContext toolContext) {
        Long userId = (Long) toolContext.getContext().get("userId");
        return addressRepository.findAddressLinesByUserId(userId);
    }
}
