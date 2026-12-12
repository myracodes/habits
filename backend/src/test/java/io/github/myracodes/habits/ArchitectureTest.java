package io.github.myracodes.habits;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

/**
 * Checks the hexagonal architecture rules on the compiled code (see AGENTS.md):
 * dependencies point inwards, and the core does not depend on any framework.
 */
@AnalyzeClasses(packages = "io.github.myracodes.habits", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    @ArchTest
    static final ArchRule domainOnlyDependsOnJava = classes()
            .that().resideInAPackage("..domain..")
            .should().onlyDependOnClassesThat().resideInAnyPackage("java..", "..domain..")
            .because("the domain holds the business rules and must not depend on a framework or an outer layer");

    @ArchTest
    static final ArchRule applicationOnlyDependsOnJavaAndTheDomain = classes()
            .that().resideInAPackage("..application..")
            .should().onlyDependOnClassesThat().resideInAnyPackage("java..", "..domain..", "..application..")
            .because("use cases are plain Java: frameworks and technical details belong to the adapters");

    @ArchTest
    static final ArchRule incomingAdaptersDoNotUseOutgoingAdapters = noClasses()
            .that().resideInAPackage("..adapter.in..")
            .should().dependOnClassesThat().resideInAPackage("..adapter.out..")
            .because("a controller goes through the use cases, never straight to the storage");

}
